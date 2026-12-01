import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { Eyebrow } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/Icon";
import { faqs, nextSteps, steps } from "@/components/home/HomeSections";
import { EvidenceCard } from "@/components/home/EvidenceCard";
import { demoSpecialist } from "@/data/specialists";

export const metadata: Metadata = {
  title: "How it works",
  description: "Tell us what you need, choose whether to hear from one, two or three vetted specialists, and they contact you. Here's exactly what happens.",
};

const asks = [
  { q: "What you want to improve", why: "So we only match you with specialists who do that work." },
  { q: "Whether you own the property, and whether it's a home or a business", why: "Specialists need the owner's agreement to quote and carry out work, so we only put owners in touch." },
  { q: "Your postcode", why: "So we can check early that we cover your area, before you answer anything else. We won't pass it to any company until you ask us to put you in touch." },
  { q: "A few questions about your home", why: "Property type, what you have now and what matters to you, so specialists understand your project before they call." },
  { q: "Whether the property is listed or in a conservation area", why: "Because extra rules can apply, and specialists should know." },
  { q: "When you're looking to do the work", why: "If you're only researching, we won't pass your details on." },
  { q: "Your contact details", why: "Asked last, only once you've seen exactly what happens next." },
];

export default function HowItWorksPage() {
  return (
    <div>
      <section aria-labelledby="hiw-heading" className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:py-16">
          <div className="grid max-w-2xl gap-5">
            <Eyebrow>How it works</Eyebrow>
            <h1 id="hiw-heading" className="text-[36px] font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-5xl">
              The right specialists, introduced openly
            </h1>
            <p className="text-lg text-muted sm:text-xl">
              It takes about two minutes. You&apos;ll know who will contact you, and why, before anyone does.
            </p>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="grid content-start gap-2">
                <span className="grid size-10 place-items-center rounded-full border-[1.5px] border-blue font-display font-bold text-blue" aria-hidden="true">
                  {i + 1}
                </span>
                <h2 className="text-lg font-bold">{s.title}</h2>
                <p className="text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="asks-heading" className="mx-auto grid max-w-4xl gap-6 px-4 py-14 sm:px-6">
        <h2 id="asks-heading" className="text-[28px] font-bold leading-tight">
          What we ask, and why
        </h2>
        <dl className="grid divide-y divide-line rounded-[var(--radius-panel)] border border-line bg-surface">
          {asks.map((a) => (
            <div key={a.q} className="grid gap-1 p-5 sm:grid-cols-[260px_1fr] sm:gap-6">
              <dt className="font-display font-bold">{a.q}</dt>
              <dd className="text-muted">{a.why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="after-heading" className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6">
          <h2 id="after-heading" className="text-[28px] font-bold leading-tight">
            After you get in touch
          </h2>
          <ol className="grid gap-6 md:grid-cols-4">
            {nextSteps.map((s) => (
              <li key={s.title} className="grid content-start gap-2 border-t-2 border-blue pt-4">
                <h3 className="text-[17px] font-bold">{s.title}</h3>
                <p className="text-[15px] text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="text-muted">
            Not ready yet? Tell us you&apos;re just researching. We won&apos;t share your details, and you can save your
            progress or delete your answers.
          </p>
        </div>
      </section>

      <section id="who-we-introduce" aria-labelledby="who-heading" className="mx-auto grid max-w-6xl scroll-mt-20 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12">
        <div className="grid max-w-2xl gap-4">
          <h2 id="who-heading" className="text-[28px] font-bold leading-tight">
            Who we introduce
          </h2>
          <p className="text-lg">
            Independent local businesses. They aren&apos;t part of {site.name} and we aren&apos;t part of them: we don&apos;t
            do the work, and any contract is between you and the business you choose.
          </p>
          <ul className="grid gap-2 pl-5 text-muted [list-style:disc]">
            <li>
              Each one has passed{" "}
              <Link href="/how-we-check" className="text-blue">
                our required checks
              </Link>
              , including any registration the law requires for the work, such as Gas Safe for gas work. Those
              who&apos;ve passed every one of our checks show the Vetted North Verified badge.
            </li>
            <li>They cover your postcode and do the kind of work you need.</li>
            <li>Their checks have been confirmed within the last 12 months.</li>
          </ul>
          <p className="text-muted">
            We don&apos;t publish a list of companies. Instead, once you&apos;ve told us about your project, we show you exactly
            who we&apos;re introducing, with the checks they&apos;ve passed, before anyone contacts you.
          </p>
        </div>
        <div className="mx-auto w-full max-w-md">
          <EvidenceCard specialist={demoSpecialist} />
          <p className="mt-3 text-center text-[13px] text-muted">What you&apos;ll see for each specialist. This company is fictional.</p>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="mx-auto grid max-w-4xl gap-6 px-4 py-14 sm:px-6">
        <h2 id="faq-heading" className="text-[28px] font-bold leading-tight">
          Questions
        </h2>
        <div className="grid divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <div key={f.q} className="grid gap-1 py-4">
              <h3 className="text-lg font-bold">{f.q}</h3>
              <p className="text-muted">
                {f.a}
                {f.link && (
                  <>
                    {" "}
                    <Link href={f.link.href} className="text-blue">
                      {f.link.label}
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
        <p className="text-muted">
          How do we decide who to introduce? See{" "}
          <Link href="/how-we-check" className="text-blue">
            how we check specialists
          </Link>
          . {site.name} is free for homeowners. Specialists pay us a fee for introductions.
        </p>
        <ButtonLink href="/find-a-specialist" className="justify-self-start">
          Find a specialist <ArrowIcon />
        </ButtonLink>
      </section>
    </div>
  );
}
