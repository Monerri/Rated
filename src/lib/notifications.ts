import { site } from "@/config/site";
import { launch } from "@/config/launch";
import { bindings } from "@/lib/cloudflare";
import { verifiedBadge, vettingChecks } from "@/config/vetting";
import { isVerified } from "@/lib/vetting";
import { checkRows } from "@/lib/checkSummary";
import { describeGuarantees, guaranteesOf } from "@/lib/guarantees";
import { formatMonthYear } from "@/lib/format";
import { numberWord, SAVED_PROGRESS_MONTHS } from "@/lib/consent";
import { formatCredits, priceListFor } from "@/lib/billing";
import { topUpInstructions } from "@/lib/payments";
import type { Enquiry, InterestRegistration, SavedProgress, Specialist, SupplierApplication } from "@/lib/types";

export interface Email {
  to: string;
  subject: string;
  text: string;
  /** Formatted version, added when sending (see withFooter). */
  html?: string;
  replyTo?: string;
}

/** Delivery boundary. Every email the site sends goes through this. */
export interface EmailSender {
  send(email: Email): Promise<void>;
}

/** Prototype sender: logs the email instead of sending it. The address is redacted. */
const prototypeSender: EmailSender = {
  async send(email) {
    console.info(`[prototype] email not sent\nTo: [redacted]\nSubject: ${email.subject}\n\n${email.text}\n`);
  },
};

/** Sends through Resend's HTTP API. Throws if Resend refuses the email. */
function resendSender(apiKey: string, from: string): EmailSender {
  return {
    async send(email) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          ...(email.html ? { html: email.html } : {}),
          reply_to: email.replyTo ?? site.contactEmail,
        }),
      });
      if (!res.ok) {
        throw new Error(`Resend refused the email "${email.subject}": ${res.status} ${await res.text()}`);
      }
    },
  };
}

/** Demo specialists have example.com addresses, so their emails go to our own inbox instead, marked as such. */
function redirectDemo(email: Email): Email {
  if (!email.to.endsWith("@example.com")) return email;
  const admin = bindings().ADMIN_EMAIL ?? site.contactEmail;
  return {
    ...email,
    to: admin,
    subject: `[Demo specialist copy] ${email.subject}`,
    text: `This email would have gone to the demonstration specialist ${email.to}. It has been sent to you instead.\n\n${email.text}`,
  };
}

/**
 * The company details UK law requires on business letters, which include
 * emails (Trading Disclosures Regulations 2015, regulations 24 and 25).
 * Added to the end of every email the site sends.
 */
export function companyFooter(): string {
  const l = site.legal;
  return `\n\n--\n${site.name} is a trading name of ${l.companyName}, registered in ${l.placeOfRegistration}, company no. ${l.companyNumber}. Registered office: ${l.registeredOffice}.`;
}

const escapeHtml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Web addresses become links. Runs on escaped text, so only our own markup is added. */
const linkify = (t: string) => t.replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (url) => `<a href="${url}" style="color:#1d5fa8">${url}</a>`);

/**
 * Adds the company details to every email. The plain-text version ends with
 * them at normal size (plain text has no sizes). The formatted version keeps
 * the email's layout exactly, with the details at half the size of the text.
 */
export function withFooter(email: Email): Email {
  const body = email.text.trimEnd();
  const footer = companyFooter().replace(/^\s*--\s*/, "");
  return {
    ...email,
    text: `${body}${companyFooter()}\n`,
    html: `<!doctype html><html><body style="margin:0;padding:16px;background:#ffffff">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1c2321;white-space:pre-wrap">${linkify(escapeHtml(body))}</div>
<p style="font-family:Arial,Helvetica,sans-serif;font-size:8px;line-height:1.4;color:#5b6461;margin:24px 0 0;border-top:1px solid #e3ded4;padding-top:8px">${escapeHtml(footer)}</p>
</body></html>`,
  };
}

/**
 * Uses Resend when RESEND_API_KEY is set (a Worker secret). Without it, emails
 * are logged only, but only where there's no database either (local
 * `next dev`): on Cloudflare a missing key is a failure, so no record ever
 * says an email was sent when it wasn't. For a local Workers preview, put
 * EMAIL_LOG_ONLY=1 in .dev.vars.
 */
export const emailSender: EmailSender = {
  async send(email) {
    const { RESEND_API_KEY, EMAIL_FROM, DB, EMAIL_LOG_ONLY } = bindings();
    if (EMAIL_LOG_ONLY === "1") return prototypeSender.send(withFooter(redirectDemo(email)));
    if (!RESEND_API_KEY && DB) throw new Error("RESEND_API_KEY is not set, so emails can't be sent.");
    const sender = RESEND_API_KEY
      ? resendSender(RESEND_API_KEY, EMAIL_FROM ?? `${site.name} <${site.contactEmail}>`)
      : prototypeSender;
    await sender.send(withFooter(redirectDemo(email)));
  },
};

/** Sends and reports success instead of throwing. Failures are logged without the address. */
export async function trySend(email: Email): Promise<boolean> {
  try {
    await emailSender.send(email);
    return true;
  } catch (err) {
    console.error(`Email failed: ${email.subject}`, err instanceof Error ? err.message : err);
    return false;
  }
}

const DEMO_NOTE =
  "Please note: this is a prototype. The specialists below are fictional demonstration data, not real companies.\n\n";

function checksBlock(s: Specialist): string {
  const badge = isVerified(s)
    ? `  ★ ${verifiedBadge.name}: passed every one of our checks`
    : `  Checked specialist: passed our required checks (not yet ${verifiedBadge.name})`;
  const lines = checkRows(s).map(
    (row) =>
      `  ${row.special ? "★" : row.status === "passed" ? "✓" : row.status === "not_required" ? "–" : "○"} ${row.title}: ${row.detail}` +
      (row.items ?? []).map((item) => `\n      - ${item.term}: ${item.description}`).join(""),
  );
  return `${badge}\n${lines.join("\n")}\n  Checks last confirmed: ${formatMonthYear(s.checksLastConfirmed)}`;
}

/** Sent to the homeowner first, so they know who will contact them and why. */
export function customerMatchEmail(e: Enquiry, specialists: Specialist[], serviceName: string, leftOutEarlier = false): Email {
  const n = specialists.length;
  const names = specialists.map((s) => s.name);
  const nameList = n === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[n - 1]}`;
  const demo = specialists.some((s) => s.isDemo);
  const fewer =
    n < e.specialistsRequested
      ? `You asked to hear from ${numberWord(e.specialistsRequested)}. Right now ${numberWord(n)} vetted ${n === 1 ? "specialist is" : "specialists are"} available for your enquiry, so we've introduced ${n === 1 ? "them" : "all of them"}.\n\n`
      : "";
  const earlier = leftOutEarlier
    ? `You've asked us about ${serviceName.toLowerCase()} before, so we haven't included the specialists we introduced you to then.\n\n`
    : "";
  const blocks = specialists
    .map((s) => `${s.name}\n${checksBlock(s)}`)
    .join("\n\n");
  return {
    to: e.contact.email,
    subject: n === 1 ? `Your ${serviceName} specialist: ${names[0]}` : `Your ${n} ${serviceName} specialists`,
    text: `${demo ? DEMO_NOTE : ""}Hello ${e.contact.firstName},

Thanks for telling us about your ${serviceName.toLowerCase()} project. We've matched you with ${n === 1 ? "one vetted local specialist" : `${numberWord(n)} vetted local specialists`}:

${blocks}

${earlier}${fewer}What happens next
1. We're passing your answers and contact details to ${nameList} now.
2. ${n === 1 ? "They'll" : "Each will"} contact you ${site.specialistResponseTime} by phone or email to talk through your project.
3. Any quote is between you and them, and there's no obligation to go ahead.

Every specialist we introduce has passed our required checks. Those marked ${verifiedBadge.name} have passed every one of our checks. What we check: ${site.url}/how-we-check

No other company has been given your details. In about two weeks we'll email you once to ask how it went.

Your answers
${e.summary.map((r) => `  ${r.label}: ${r.value}`).join("\n")}

If you'd rather not be contacted after all, reply to this email and we'll let ${n === 1 ? "them" : "them all"} know.

${site.name}
`,
  };
}

/** Sent to each specialist after the homeowner has been told who they are. */
export function specialistEnquiryEmail(
  e: Enquiry,
  s: Specialist,
  introduced: number,
  serviceName: string,
  billing: { priceCredits: number; listPriceCredits: number; balanceCredits: number; description: string } | null = null,
): Email {
  const shared =
    introduced === 1
      ? "You're the only specialist we've introduced for this enquiry."
      : `The homeowner chose to hear from ${numberWord(e.specialistsRequested)} specialists. We've introduced ${numberWord(introduced)}, including you.`;
  return {
    to: s.enquiryEmail,
    subject: `New ${serviceName} enquiry: ${e.postcode}`,
    text: `${s.isDemo ? DEMO_NOTE : ""}Hello ${s.name},

A homeowner has asked to be put in touch about ${serviceName.toLowerCase()}. We've told them to expect your call or email ${site.specialistResponseTime}. ${shared}

Name: ${e.contact.firstName} ${e.contact.lastName}
Phone: ${e.contact.phone}
Email: ${e.contact.email}
Postcode: ${e.postcode}

Their answers
${e.summary.map((r) => `  ${r.label}: ${r.value}`).join("\n")}

Enquiry reference: ${e.id}
${
  billing && billing.priceCredits === 0
    ? `
This introduction is free. We're still welcoming specialists before we start advertising to homeowners in ${launch.advertisingFrom}, so introductions until then aren't charged and nothing has been taken from your balance. It's recorded on your account, and would normally cost ${formatCredits(billing.listPriceCredits)}.
Your balance is still ${formatCredits(billing.balanceCredits)}.

If this lead isn't genuine (for example, the details are wrong or it's a duplicate), please let us know by replying to this email.
`
    : billing
    ? `
This lead cost ${formatCredits(billing.priceCredits)} from your balance: ${billing.description}.
Your balance is now ${formatCredits(billing.balanceCredits)}.${
        billing.balanceCredits < billing.priceCredits
          ? `
Your balance won't cover another lead like this one. Top up to keep receiving leads.

${topUpInstructions(s)}`
          : ""
      }
If this lead isn't genuine (for example, the details are wrong or it's a duplicate), reply within 7 days and we'll look into a refund to your balance.
`
    : ""
}
${site.name}
`,
  };
}

function adminEmail(): string {
  return bindings().ADMIN_EMAIL ?? site.contactEmail;
}

/** A specialist wasn't considered for a lead because their balance was too low. No homeowner details. */
export function missedLeadEmail(s: Specialist, serviceName: string, area: string, priceCredits: number, balanceCredits: number): Email {
  return {
    to: s.enquiryEmail,
    subject: `You missed a ${serviceName} lead in ${area}`,
    text: `${s.isDemo ? DEMO_NOTE : ""}Hello ${s.name},

A homeowner in the ${area} area has just asked to be put in touch about ${serviceName.toLowerCase()}. You cover that area, but your balance of ${formatCredits(balanceCredits)} didn't cover the lead price of ${formatCredits(priceCredits)}, so you weren't considered for it.

Top up your credits to make sure you're considered for the next one. Larger top-ups come with bonus credits.

${topUpInstructions(s)}

${site.name}
`,
  };
}

/** Sent when a lead takes a specialist's balance below their cheapest lead, which switches them off until they top up. */
export function listingPausedEmail(s: Specialist, balanceCredits: number, minimumFeeCredits: number): Email {
  return {
    to: s.enquiryEmail,
    subject: `Your ${site.name} listing is paused until you top up`,
    text: `${s.isDemo ? DEMO_NOTE : ""}Hello ${s.name},

Your balance is now ${formatCredits(balanceCredits)}, which is less than your cheapest lead, at ${formatCredits(minimumFeeCredits)}. Until you top up, you won't be considered for new leads.

Your listing switches back on by itself as soon as your balance covers a lead.

${topUpInstructions(s)}

${site.name}
`,
  };
}

/** Tells us a specialist has been switched off automatically by a low balance. */
export function listingPausedAlertEmail(s: Specialist, balanceCredits: number, minimumFeeCredits: number): Email {
  return {
    to: adminEmail(),
    subject: `Paused for low balance: ${s.name}`,
    text: `${s.name}'s balance is now ${formatCredits(balanceCredits)}, below their cheapest lead at ${formatCredits(minimumFeeCredits)}. They've been switched off automatically and told how to top up. They'll switch back on by themselves once a top-up is added on the admin page.
`,
  };
}

/** Sent once, about two weeks after an introduction. */
export function feedbackRequestEmail(to: string, firstName: string, serviceName: string, specialistNames: string[], link: string): Email {
  const who = specialistNames.length === 1 ? specialistNames[0] : `${specialistNames.slice(0, -1).join(", ")} and ${specialistNames[specialistNames.length - 1]}`;
  return {
    to,
    subject: `How did it go with your ${serviceName.toLowerCase()} enquiry?`,
    text: `Hello ${firstName},

About two weeks ago we introduced you to ${who} about your ${serviceName.toLowerCase()} project. We'd like to know how it went.

It takes about a minute: did they get in touch, and how would you rate them?
${link}

Your answers help us decide which specialists we keep introducing. We won't share your answers with anyone unless you say we can quote you.

This is the only email we'll send you about it.

${site.name}
`,
  };
}

/** A homeowner told us a specialist never got in touch. */
export function noContactAlertEmail(serviceName: string, area: string, enquiryId: string, specialistNames: string[]): Email {
  return {
    to: adminEmail(),
    subject: `Not contacted: ${serviceName} enquiry in ${area}`,
    text: `A homeowner in ${area} says these specialists never got in touch about their ${serviceName.toLowerCase()} enquiry:
${specialistNames.map((n) => `  - ${n}`).join("\n")}

Enquiry reference: ${enquiryId}

Worth following up with the specialist. If the lead was paid for, this may also be grounds for a refund to their balance.
`,
  };
}

/** Tells us when a homeowner got fewer specialists than they asked for because of low balances. */
export function lostLeadAlertEmail(
  serviceName: string,
  outward: string,
  requested: number,
  introduced: number,
  underfunded: Specialist[],
): Email {
  return {
    to: adminEmail(),
    subject: `Lead ${introduced === 0 ? "lost" : "only partly placed"}: ${serviceName} in ${outward}`,
    text: `A homeowner in ${outward} asked to hear from ${numberWord(requested)} ${serviceName} specialist${requested === 1 ? "" : "s"}. ${
      introduced === 0
        ? "Nobody could take the lead, so the homeowner was told no specialist is available yet."
        : `Only ${numberWord(introduced)} could be introduced.`
    }

These specialists cover the area but didn't have enough credit:
${underfunded.map((s) => `  - ${s.name}`).join("\n")}

They've each been told they missed a lead.
`,
  };
}

/** Sent to someone who saved their progress, with links to resume or delete it. */
export function savedProgressEmail(p: SavedProgress, serviceName: string, origin: string): Email {
  const link = `${origin}/saved/${p.token}`;
  return {
    to: p.email,
    subject: `Your saved ${serviceName} answers`,
    text: `Hello,

We've saved your ${serviceName.toLowerCase()} answers. We haven't shared them with anyone.

Carry on when you're ready, or delete your answers, here:
${link}

We'll delete them automatically after ${SAVED_PROGRESS_MONTHS} months.

${site.name}
`,
  };
}

function unsubscribeLine(r: InterestRegistration, origin: string) {
  return `Don't want this email? Unsubscribe here: ${origin}/unsubscribe/${r.token}`;
}

/** Confirms a register-interest request, with a way to undo it. */
export function interestConfirmationEmail(r: InterestRegistration, serviceName: string, origin: string): Email {
  return {
    to: r.email,
    subject: `We'll let you know when ${serviceName} is available`,
    text: `Hello ${r.firstName},

Thanks for registering your interest in ${serviceName}. We'll send you one email when it becomes available in your area.

This isn't an enquiry, and no company has been given your details.

${unsubscribeLine(r, origin)}

${site.name}
`,
  };
}

/** The single email a register-interest consent covers. */
export function serviceAvailableEmail(
  r: InterestRegistration,
  serviceName: string,
  serviceSlug: string,
  regionName: string,
  origin: string,
): Email {
  return {
    to: r.email,
    subject: `${serviceName} is now available in your area`,
    text: `Hello ${r.firstName},

You asked us to let you know when ${serviceName} became available in your area. It's now available across ${regionName}.

If you'd like to be matched with a vetted local specialist, it takes about two minutes:
${origin}/find-a-specialist/${serviceSlug}

This is the only email we'll send you about it. We won't contact you again unless you start an enquiry.

${site.name}
`,
  };
}

/** Acknowledges a supplier application. Makes no promise of acceptance. */
export function supplierAcknowledgementEmail(a: SupplierApplication): Email {
  return {
    to: a.email,
    subject: `We've received your details: ${a.companyName}`,
    text: `Hello ${a.contactName},

Thanks for your interest in receiving introductions from ${site.name}. We've received your details and will review your business against our current requirements:

${vettingChecks.map((c) => `  - ${c.title}`).join("\n")}

${(() => {
  const prices = priceListFor(a.servicesOffered ?? [], a.leadTypes);
  return prices
    ? `How introductions are charged
You pay for introductions with prepaid credits, and only when one is sent to you. One credit is worth £1, and larger top-ups come with bonus credits. Our current prices for the work you do:

${prices}

The full terms are at ${site.url}/supplier-terms

`
    : `We'll send you our prices for the work you do when we review your application. You can read how introductions and prepaid credits work at ${site.url}/supplier-terms

`;
})()}If your business passes our checks, we'll email you to say you're approved, and you can start receiving introductions straight away. The Specialist terms you accepted only apply if we accept your business. We review every application, but we can't accept every business.

Reference: ${a.id}

${site.name}
`,
  };
}

/** Internal notification so the team can start the review. */
export function supplierApplicationInternalEmail(a: SupplierApplication, serviceName: string): Email {
  return {
    to: site.supplierApplicationsEmail,
    subject: `New supplier application: ${a.companyName}`,
    text: `Company: ${a.companyName}
${a.businessType === "sole_trader" ? "Business: sole trader (check identity and address)" : `Companies House: ${a.companiesHouseNumber} (https://find-and-update.company-information.service.gov.uk/company/${a.companiesHouseNumber})`}
Contact: ${a.contactName}, ${a.phone}, ${a.email}
Website: ${a.website ?? "not given"}
Services: ${serviceName}${
      a.leadTypes && Object.keys(a.leadTypes).length
        ? `\nWork taken on: ${Object.entries(a.leadTypes).map(([slug, kinds]) => `${slug}: ${kinds.join(", ")}`).join("; ")}`
        : ""
    }${a.otherServices ? `\nAlso does: ${a.otherServices}` : ""}
Where they work: ${a.basePostcode ? `within ${a.radiusMiles} miles of ${a.basePostcode}${a.excludedPostcodes ? `, not ${a.excludedPostcodes}` : ""}` : [...a.areasCovered, a.otherAreas].filter(Boolean).join(", ")}
Trade schemes: ${a.competentPersonScheme}
Insurance-backed guarantee provider: ${a.insuranceBackedGuaranteeProvider || "none given"}
Own workmanship guarantee: ${describeGuarantees(guaranteesOf(a))}
Google profile: ${a.googleProfileUrl}

About the business:
${a.description}

Recommended by: ${a.recommendedBy?.name ?? "Not given"}

Anything else:
${a.anythingElse ?? "Nothing"}

Reference: ${a.id}

Review and approve it on the admin page: ${site.url}/admin
`,
  };
}

export const contactTopics = [
  { value: "question", label: "A question about the service" },
  { value: "enquiry", label: "An enquiry I've made" },
  { value: "specialist", label: "A specialist you introduced" },
  { value: "privacy", label: "My personal information" },
  { value: "supplier", label: "Receiving introductions (for businesses)" },
  { value: "service", label: "Suggesting a service we don't cover" },
  { value: "other", label: "Something else" },
];

/** A message from the contact form, sent to the team inbox. */
export function contactMessageEmail(m: { name: string; email: string; topic: string; message: string }): Email {
  const topic = contactTopics.find((t) => t.value === m.topic)?.label ?? m.topic;
  return {
    to: site.contactEmail,
    replyTo: m.email,
    subject: `Contact form: ${topic}`,
    text: `From: ${m.name} <${m.email}>
Topic: ${topic}

${m.message}
`,
  };
}
