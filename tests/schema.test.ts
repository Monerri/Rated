import { test } from "node:test";
import assert from "node:assert/strict";
import { site } from "@/config/site";
import { jsonLdString, siteJsonLd } from "@/lib/schema";

test("site structured data names the business only: no people, no address, no owner's name", () => {
  const text = JSON.stringify(siteJsonLd());
  assert.ok(!/"Person"|address|founder|employee|reviewedBy|legalName/i.test(text));
  assert.ok(!text.includes(site.legal.companyName), "the company name (the owner's name) stays on the Company information page");
  assert.ok(!text.includes(site.legal.registeredOffice.split(",")[0]));
  const org = siteJsonLd()["@graph"][0] as { name: string; sameAs: string[]; identifier: { value: string } };
  assert.equal(org.name, site.name);
  assert.equal(org.identifier.value, site.legal.companyNumber);
  assert.ok(org.sameAs.some((u) => u.includes(`/company/${site.legal.companyNumber}`)));
  assert.ok(org.sameAs.some((u) => u.startsWith("https://www.facebook.com/")));
});

test("structured data can't close its script tag", () => {
  assert.ok(!jsonLdString({ a: "</script><script>alert(1)</script>" }).includes("<"));
});
