import { bindings, type D1 } from "@/lib/cloudflare";
import { SAVED_PROGRESS_MONTHS } from "@/lib/consent";
import type {
  Enquiry,
  FeedbackRequest,
  InterestRegistration,
  LedgerEntry,
  ListingSwitch,
  MissedLead,
  BlogImageMeta,
  BlogPost,
  PostKind,
  ReferralAward,
  ReferralConfirmation,
  SavedProgress,
  ServiceOverride,
  Specialist,
  SupplierApplication,
} from "@/lib/types";

/**
 * Persistence boundary. Pages and API routes call this interface only.
 * On Cloudflare, records are kept in the D1 database bound as DB. Without that binding (local `next dev`, the build) the
 * in-memory prototype store is used instead.
 */
export interface RecordStore {
  saveInterestRegistration(record: InterestRegistration): Promise<void>;
  getInterestRegistration(token: string): Promise<InterestRegistration | null>;
  listInterestRegistrations(serviceSlug: string): Promise<InterestRegistration[]>;
  deleteInterestRegistration(token: string): Promise<void>;
  updateInterestRegistration(
    token: string,
    patch: Partial<Pick<InterestRegistration, "notifiedAt" | "unsubscribedAt">>,
  ): Promise<void>;

  saveEnquiry(record: Enquiry): Promise<void>;
  updateEnquiry(
    id: string,
    patch: Partial<Pick<Enquiry, "customerNotifiedAt" | "specialistNotifications" | "feedbackRequestedAt">>,
  ): Promise<void>;
  /** Enquiries created between two dates (ISO), oldest first. */
  listEnquiries(from: string, to: string): Promise<Enquiry[]>;

  saveFeedback(record: FeedbackRequest): Promise<void>;
  getFeedback(token: string): Promise<FeedbackRequest | null>;
  /** Feedback requests created since a date, newest first. */
  listFeedback(since: string): Promise<FeedbackRequest[]>;

  saveProgress(record: SavedProgress): Promise<void>;
  getProgress(token: string): Promise<SavedProgress | null>;
  deleteProgress(token: string): Promise<boolean>;

  getServiceOverrides(): Promise<ServiceOverride[]>;
  saveServiceOverride(override: ServiceOverride): Promise<void>;

  saveSupplierApplication(record: SupplierApplication): Promise<void>;
  getSupplierApplication(id: string): Promise<SupplierApplication | null>;
  /** Applications, newest first. */
  listSupplierApplications(): Promise<SupplierApplication[]>;

  /** Specialists approved on /admin (demo specialists live in data/specialists.ts). */
  saveSpecialist(record: Specialist): Promise<void>;
  listSpecialists(): Promise<Specialist[]>;

  /** Adds a line to a specialist's account. */
  addLedgerEntry(entry: LedgerEntry): Promise<void>;
  /**
   * Adds a lead charge only if the balance covers it, in one atomic step, so
   * two leads at once can't spend the same money. False if it doesn't.
   */
  chargeIfFunded(entry: LedgerEntry): Promise<boolean>;
  /** Current balance in credits for every specialist with an account. */
  getBalances(): Promise<Record<string, number>>;
  /** Ledger lines since a date (ISO), newest first. */
  listLedger(since: string, limit?: number): Promise<LedgerEntry[]>;
  /** Every ledger line for one specialist, oldest first. */
  listLedgerFor(supplierSlug: string): Promise<LedgerEntry[]>;
  saveMissedLead(record: MissedLead): Promise<void>;
  listMissedLeads(since: string): Promise<MissedLead[]>;

  /** Records a manual on/off switch for a specialist's listing. */
  addListingSwitch(record: ListingSwitch): Promise<void>;
  /** The latest switch for every specialist who has one. */
  getListingSwitches(): Promise<Record<string, ListingSwitch>>;

  /** Saves (or, before any award, replaces) the owner's confirmation of who recommended an application. */
  saveReferralConfirmation(c: ReferralConfirmation): Promise<void>;
  getReferralConfirmation(applicationId: string): Promise<ReferralConfirmation | null>;
  listReferralConfirmations(): Promise<ReferralConfirmation[]>;
  /**
   * Records a referral award and its two ledger lines in one step. False,
   * with nothing written, if this application has already had an award, so
   * a referral can never be paid twice.
   */
  claimReferralAward(award: ReferralAward, lines: LedgerEntry[]): Promise<boolean>;
  getReferralAward(applicationId: string): Promise<ReferralAward | null>;
  listReferralAwards(): Promise<ReferralAward[]>;

  /** Blog posts and guides written on /admin. `kind` defaults to the blog. */
  saveBlogPost(post: BlogPost, kind?: PostKind): Promise<void>;
  getBlogPost(slug: string, kind?: PostKind): Promise<BlogPost | null>;
  listBlogPosts(kind?: PostKind): Promise<BlogPost[]>;
  deleteBlogPost(slug: string, kind?: PostKind): Promise<void>;
  /** Stores an image (base64) for blog posts. */
  saveBlogImage(meta: BlogImageMeta & { contentType: string; base64: string; createdAt: string }): Promise<void>;
  getBlogImage(id: string): Promise<(BlogImageMeta & { contentType: string; base64: string }) | null>;
}

/**
 * Prototype store. Records live in server memory only: they disappear on
 * restart and are not shared between server instances. Kept on globalThis
 * so every route in the process sees the same data. Contact details are
 * redacted from the log.
 */
interface Memory {
  interest: Map<string, InterestRegistration>;
  enquiries: Map<string, Enquiry>;
  progress: Map<string, SavedProgress>;
  overrides: Map<string, ServiceOverride>;
  suppliers: Map<string, SupplierApplication>;
  specialists: Map<string, Specialist>;
  ledger: LedgerEntry[];
  missed: MissedLead[];
  feedback: Map<string, FeedbackRequest>;
  switches: ListingSwitch[];
  referralConfirmations?: Map<string, ReferralConfirmation>;
  referralAwards?: Map<string, ReferralAward>;
  blogPosts?: Map<string, BlogPost>;
  guidePosts?: Map<string, BlogPost>;
  blogImages?: Map<string, BlogImageMeta & { contentType: string; base64: string }>;
}

const g = globalThis as typeof globalThis & { __vnMemory?: Memory };
const memory: Memory = (g.__vnMemory ??= {
  interest: new Map(),
  enquiries: new Map(),
  progress: new Map(),
  overrides: new Map(),
  suppliers: new Map(),
  specialists: new Map(),
  ledger: [],
  missed: [],
  feedback: new Map(),
  switches: [],
});

/** In-memory posts for one section (local preview and tests). */
function postMap(kind: PostKind): Map<string, BlogPost> {
  return kind === "guides" ? (memory.guidePosts ??= new Map()) : (memory.blogPosts ??= new Map());
}

/** D1 tables for posts, by section. Fixed names only, never from input. */
const postTable: Record<PostKind, string> = { blog: "blog_posts", guides: "guide_posts" };

function log(label: string, record: object) {
  console.info(`[prototype] ${label} (in memory only)`, JSON.stringify(record, redact, 2));
}

function redact(key: string, value: unknown) {
  return ["email", "phone", "lastName", "token"].includes(key) ? "[redacted]" : value;
}

const prototypeStore: RecordStore = {
  async saveInterestRegistration(record) {
    memory.interest.set(record.token, record);
    log("interest registration", record);
  },
  async getInterestRegistration(token) {
    return memory.interest.get(token) ?? null;
  },
  async listInterestRegistrations(serviceSlug) {
    return [...memory.interest.values()].filter((r) => r.serviceSlug === serviceSlug);
  },
  async deleteInterestRegistration(token) {
    memory.interest.delete(token);
  },
  async updateInterestRegistration(token, patch) {
    const r = memory.interest.get(token);
    if (r) memory.interest.set(token, { ...r, ...patch });
  },

  async saveEnquiry(record) {
    memory.enquiries.set(record.id, record);
    log("enquiry", record);
  },
  async listEnquiries(from, to) {
    return [...memory.enquiries.values()].filter((e) => e.createdAt >= from && e.createdAt < to);
  },
  async saveFeedback(record) {
    memory.feedback.set(record.token, record);
  },
  async getFeedback(token) {
    return memory.feedback.get(token) ?? null;
  },
  async listFeedback(since) {
    return [...memory.feedback.values()].filter((f) => f.createdAt >= since).reverse();
  },
  async updateEnquiry(id, patch) {
    const e = memory.enquiries.get(id);
    if (e) memory.enquiries.set(id, { ...e, ...patch });
  },

  async saveProgress(record) {
    memory.progress.set(record.token, record);
    log("saved progress", record);
  },
  async getProgress(token) {
    return memory.progress.get(token) ?? null;
  },
  async deleteProgress(token) {
    const existed = memory.progress.delete(token);
    if (existed) console.info("[prototype] saved progress deleted");
    return existed;
  },

  async getServiceOverrides() {
    return [...memory.overrides.values()];
  },
  async saveServiceOverride(override) {
    memory.overrides.set(override.serviceSlug, override);
    log("service override", override);
  },

  async saveSupplierApplication(record) {
    memory.suppliers.set(record.id, record);
    log("supplier application", record);
  },
  async getSupplierApplication(id) {
    return memory.suppliers.get(id) ?? null;
  },
  async listSupplierApplications() {
    return [...memory.suppliers.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async saveSpecialist(record) {
    (memory.specialists ??= new Map()).set(record.slug, record);
    log("specialist", record);
  },
  async listSpecialists() {
    return [...(memory.specialists ?? new Map()).values()];
  },

  async addLedgerEntry(entry) {
    memory.ledger.push(entry);
  },
  async chargeIfFunded(entry) {
    const balance = memory.ledger.filter((e) => e.supplierSlug === entry.supplierSlug).reduce((t, e) => t + e.amountCredits, 0);
    if (balance < -entry.amountCredits) return false;
    memory.ledger.push(entry);
    return true;
  },
  async getBalances() {
    const out: Record<string, number> = {};
    for (const e of memory.ledger) out[e.supplierSlug] = (out[e.supplierSlug] ?? 0) + e.amountCredits;
    return out;
  },
  async listLedger(since, limit = 500) {
    return memory.ledger.filter((e) => e.createdAt >= since).reverse().slice(0, limit);
  },
  async listLedgerFor(supplierSlug) {
    return memory.ledger.filter((e) => e.supplierSlug === supplierSlug);
  },
  async saveMissedLead(record) {
    memory.missed.push(record);
  },
  async listMissedLeads(since) {
    return memory.missed.filter((m) => m.createdAt >= since);
  },
  async addListingSwitch(record) {
    (memory.switches ??= []).push(record);
    log("listing switch", record);
  },
  async getListingSwitches() {
    const out: Record<string, ListingSwitch> = {};
    for (const r of memory.switches ?? []) out[r.supplierSlug] = r;
    return out;
  },
  async saveReferralConfirmation(c) {
    (memory.referralConfirmations ??= new Map()).set(c.applicationId, c);
  },
  async getReferralConfirmation(id) {
    return memory.referralConfirmations?.get(id) ?? null;
  },
  async listReferralConfirmations() {
    return [...(memory.referralConfirmations ?? new Map()).values()];
  },
  async claimReferralAward(award, lines) {
    const awards = (memory.referralAwards ??= new Map());
    if (awards.has(award.applicationId)) return false;
    awards.set(award.applicationId, award);
    memory.ledger.push(...lines);
    return true;
  },
  async getReferralAward(id) {
    return memory.referralAwards?.get(id) ?? null;
  },
  async listReferralAwards() {
    return [...(memory.referralAwards ?? new Map()).values()];
  },
  async saveBlogPost(post, kind = "blog") {
    postMap(kind).set(post.slug, post);
  },
  async getBlogPost(slug, kind = "blog") {
    return postMap(kind).get(slug) ?? null;
  },
  async listBlogPosts(kind = "blog") {
    return [...postMap(kind).values()].sort((a, b) => b.date.localeCompare(a.date));
  },
  async deleteBlogPost(slug, kind = "blog") {
    postMap(kind).delete(slug);
  },
  async saveBlogImage(img) {
    const { createdAt: _createdAt, ...rest } = img;
    void _createdAt;
    (memory.blogImages ??= new Map()).set(img.id, rest);
  },
  async getBlogImage(id) {
    return memory.blogImages?.get(id) ?? null;
  },
};

/**
 * D1 tables. Each record is stored whole as JSON in `data`, with the few
 * fields we look up or tidy by pulled out into columns. Created by the site
 * itself through its database binding, so deploys need no database access.
 * Add new statements to the end; never edit existing ones.
 */
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS interest_registrations (token TEXT PRIMARY KEY, service_slug TEXT NOT NULL, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS interest_by_service ON interest_registrations (service_slug)",
  "CREATE TABLE IF NOT EXISTS enquiries (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS saved_progress (token TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS service_overrides (service_slug TEXT PRIMARY KEY, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS supplier_applications (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  // Prepaid accounts. Lines are only ever added; the balance is their sum.
  "CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, supplier_slug TEXT NOT NULL, created_at TEXT NOT NULL, kind TEXT NOT NULL, amount_pence INTEGER NOT NULL, enquiry_id TEXT, note TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS ledger_by_supplier ON ledger (supplier_slug, created_at)",
  // A specialist can only ever be charged once for the same enquiry.
  "CREATE UNIQUE INDEX IF NOT EXISTS ledger_one_charge_per_lead ON ledger (enquiry_id, supplier_slug) WHERE kind = 'lead'",
  // Credits (November 2026) replace the pence ledger above, which held only test top-ups and is no longer read.
  // One credit is worth £1; paid_pence records money in (top-ups) and out (payouts).
  "CREATE TABLE IF NOT EXISTS credit_ledger (id TEXT PRIMARY KEY, supplier_slug TEXT NOT NULL, created_at TEXT NOT NULL, kind TEXT NOT NULL, amount_credits INTEGER NOT NULL, paid_pence INTEGER, enquiry_id TEXT, note TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS credit_ledger_by_supplier ON credit_ledger (supplier_slug, created_at)",
  "CREATE UNIQUE INDEX IF NOT EXISTS credit_ledger_one_charge_per_lead ON credit_ledger (enquiry_id, supplier_slug) WHERE kind = 'lead'",
  "CREATE TABLE IF NOT EXISTS missed_leads (id TEXT PRIMARY KEY, supplier_slug TEXT NOT NULL, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS feedback (token TEXT PRIMARY KEY, enquiry_id TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  // Manual on/off switches for listings. Lines are only ever added; the latest one counts.
  "CREATE TABLE IF NOT EXISTS listing_switches (id TEXT PRIMARY KEY, supplier_slug TEXT NOT NULL, created_at TEXT NOT NULL, is_on INTEGER NOT NULL, note TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS listing_switches_by_supplier ON listing_switches (supplier_slug, created_at)",
  // Specialists approved on /admin, stored whole. Kept while they work with us and six years after (privacy notice).
  "CREATE TABLE IF NOT EXISTS specialists (slug TEXT PRIMARY KEY, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, data TEXT NOT NULL)",
  // Referral credits (November 2026): the owner's confirmation per application, and at most one award per application.
  // Kept like the ledger, as the record of why referral credits were given.
  "CREATE TABLE IF NOT EXISTS referral_confirmations (application_id TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS referral_awards (application_id TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)",
  // Blog posts written on /admin (December 2026), and their images as base64. Published content, kept until deleted.
  "CREATE TABLE IF NOT EXISTS blog_posts (slug TEXT PRIMARY KEY, date TEXT NOT NULL, data TEXT NOT NULL)",
  // Guides written on /admin (December 2026), the same shape as blog posts.
  "CREATE TABLE IF NOT EXISTS guide_posts (slug TEXT PRIMARY KEY, date TEXT NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS blog_images (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, content_type TEXT NOT NULL, meta TEXT NOT NULL, data TEXT NOT NULL)",
];

/**
 * Deletes records past the retention periods in the privacy notice.
 * Timestamps are ISO 8601 strings, so they compare correctly as text.
 * Supplier applications are reviewed by hand instead: unsuccessful ones are
 * kept 24 months, businesses that join for longer.
 */
const RETENTION = [
  `DELETE FROM saved_progress WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${SAVED_PROGRESS_MONTHS} months')`,
  "DELETE FROM enquiries WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 months')",
  "DELETE FROM interest_registrations WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 months')",
  "DELETE FROM feedback WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 months')",
  "DELETE FROM missed_leads WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 months')",
  // The ledger is a financial record and is kept: it holds no homeowner details, only enquiry ids.
  // Listing switches are kept too, as the record of when each specialist was on or off.
];

/** How often the retention clean-up runs, at most. */
const RETENTION_INTERVAL_MS = 6 * 60 * 60 * 1000;

const state = globalThis as typeof globalThis & { __vnSchema?: Promise<void>; __vnRetentionAt?: number };

/** Creates the tables once per Worker instance, and tidies old records every few hours. */
async function prepare(db: D1): Promise<void> {
  state.__vnSchema ??= db
    .batch(SCHEMA.map((sql) => db.prepare(sql)))
    .then(() => undefined)
    .catch((err) => {
      state.__vnSchema = undefined; // try again on the next request
      throw err;
    });
  await state.__vnSchema;

  const now = Date.now();
  if (now - (state.__vnRetentionAt ?? 0) > RETENTION_INTERVAL_MS) {
    state.__vnRetentionAt = now;
    await db.batch(RETENTION.map((sql) => db.prepare(sql))).catch((err) => {
      console.error("Retention clean-up failed", err instanceof Error ? err.message : err);
    });
  }
}

const LEDGER_COLUMNS = "id, supplier_slug, created_at, kind, amount_credits, paid_pence, enquiry_id, note";

interface LedgerRow {
  id: string;
  supplier_slug: string;
  created_at: string;
  kind: LedgerEntry["kind"];
  amount_credits: number;
  paid_pence: number | null;
  enquiry_id: string | null;
  note: string;
}

function ledgerFromRow(r: LedgerRow): LedgerEntry {
  return {
    id: r.id,
    supplierSlug: r.supplier_slug,
    createdAt: r.created_at,
    kind: r.kind,
    amountCredits: r.amount_credits,
    paidPence: r.paid_pence,
    enquiryId: r.enquiry_id,
    note: r.note,
  };
}

/** D1 store, with the tables prepared before first use. */
function d1Store(db: D1): RecordStore {
  const store = d1Queries(db);
  return Object.fromEntries(
    Object.entries(store).map(([name, fn]) => [
      name,
      async (...args: unknown[]) => {
        await prepare(db);
        return (fn as (...a: unknown[]) => unknown)(...args);
      },
    ]),
  ) as unknown as RecordStore;
}

function d1Queries(db: D1): RecordStore {
  const one = async <T>(sql: string, key: string) => {
    const row = await db.prepare(sql).bind(key).first<{ data: string }>();
    return row ? (JSON.parse(row.data) as T) : null;
  };
  const patchJson = async <T extends object>(table: string, keyCol: string, key: string, patch: Partial<T>) => {
    const current = await one<T>(`SELECT data FROM ${table} WHERE ${keyCol} = ?`, key);
    if (!current) return;
    await db
      .prepare(`UPDATE ${table} SET data = ? WHERE ${keyCol} = ?`)
      .bind(JSON.stringify({ ...current, ...patch }), key)
      .run();
  };

  return {
    async saveInterestRegistration(r) {
      await db
        .prepare("INSERT OR REPLACE INTO interest_registrations (token, service_slug, created_at, data) VALUES (?, ?, ?, ?)")
        .bind(r.token, r.serviceSlug, r.createdAt, JSON.stringify(r))
        .run();
    },
    getInterestRegistration: (token) =>
      one<InterestRegistration>("SELECT data FROM interest_registrations WHERE token = ?", token),
    async listInterestRegistrations(serviceSlug) {
      const { results } = await db
        .prepare("SELECT data FROM interest_registrations WHERE service_slug = ? ORDER BY created_at")
        .bind(serviceSlug)
        .all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as InterestRegistration);
    },
    async deleteInterestRegistration(token) {
      await db.prepare("DELETE FROM interest_registrations WHERE token = ?").bind(token).run();
    },
    updateInterestRegistration: (token, patch) =>
      patchJson<InterestRegistration>("interest_registrations", "token", token, patch),

    async saveEnquiry(e) {
      await db
        .prepare("INSERT OR REPLACE INTO enquiries (id, created_at, data) VALUES (?, ?, ?)")
        .bind(e.id, e.createdAt, JSON.stringify(e))
        .run();
    },
    updateEnquiry: (id, patch) => patchJson<Enquiry>("enquiries", "id", id, patch),
    async listEnquiries(from, to) {
      const { results } = await db
        .prepare("SELECT data FROM enquiries WHERE created_at >= ? AND created_at < ? ORDER BY created_at")
        .bind(from, to)
        .all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as Enquiry);
    },
    async saveFeedback(f) {
      await db
        .prepare("INSERT OR REPLACE INTO feedback (token, enquiry_id, created_at, data) VALUES (?, ?, ?, ?)")
        .bind(f.token, f.enquiryId, f.createdAt, JSON.stringify(f))
        .run();
    },
    getFeedback: (token) => one<FeedbackRequest>("SELECT data FROM feedback WHERE token = ?", token),
    async listFeedback(since) {
      const { results } = await db
        .prepare("SELECT data FROM feedback WHERE created_at >= ? ORDER BY created_at DESC")
        .bind(since)
        .all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as FeedbackRequest);
    },

    async saveProgress(p) {
      await db
        .prepare("INSERT OR REPLACE INTO saved_progress (token, created_at, data) VALUES (?, ?, ?)")
        .bind(p.token, p.createdAt, JSON.stringify(p))
        .run();
    },
    getProgress: (token) => one<SavedProgress>("SELECT data FROM saved_progress WHERE token = ?", token),
    async deleteProgress(token) {
      const { meta } = await db.prepare("DELETE FROM saved_progress WHERE token = ?").bind(token).run();
      return meta.changes > 0;
    },

    async getServiceOverrides() {
      const { results } = await db.prepare("SELECT data FROM service_overrides").all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as ServiceOverride);
    },
    async saveServiceOverride(o) {
      await db
        .prepare("INSERT OR REPLACE INTO service_overrides (service_slug, data) VALUES (?, ?)")
        .bind(o.serviceSlug, JSON.stringify(o))
        .run();
    },

    async saveSupplierApplication(a) {
      await db
        .prepare("INSERT OR REPLACE INTO supplier_applications (id, created_at, data) VALUES (?, ?, ?)")
        .bind(a.id, a.createdAt, JSON.stringify(a))
        .run();
    },
    getSupplierApplication: (id) => one<SupplierApplication>("SELECT data FROM supplier_applications WHERE id = ?", id),
    async listSupplierApplications() {
      const { results } = await db.prepare("SELECT data FROM supplier_applications ORDER BY created_at DESC").all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as SupplierApplication);
    },
    async saveSpecialist(s) {
      const now = new Date().toISOString();
      await db
        .prepare(
          "INSERT INTO specialists (slug, created_at, updated_at, data) VALUES (?, ?, ?, ?) ON CONFLICT(slug) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data",
        )
        .bind(s.slug, s.onboarding?.approvedAt ?? now, now, JSON.stringify(s))
        .run();
    },
    async listSpecialists() {
      const { results } = await db.prepare("SELECT data FROM specialists ORDER BY created_at").all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as Specialist);
    },

    async addLedgerEntry(e) {
      await db
        .prepare(
          "INSERT INTO credit_ledger (id, supplier_slug, created_at, kind, amount_credits, paid_pence, enquiry_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(e.id, e.supplierSlug, e.createdAt, e.kind, e.amountCredits, e.paidPence ?? null, e.enquiryId, e.note)
        .run();
    },
    async chargeIfFunded(e) {
      // One statement, so the balance check and the charge can't be separated.
      const { meta } = await db
        .prepare(
          `INSERT INTO credit_ledger (id, supplier_slug, created_at, kind, amount_credits, paid_pence, enquiry_id, note)
           SELECT ?, ?, ?, ?, ?, NULL, ?, ?
           WHERE (SELECT COALESCE(SUM(amount_credits), 0) FROM credit_ledger WHERE supplier_slug = ?) >= ?`,
        )
        .bind(e.id, e.supplierSlug, e.createdAt, e.kind, e.amountCredits, e.enquiryId, e.note, e.supplierSlug, -e.amountCredits)
        .run();
      return meta.changes === 1;
    },
    async getBalances() {
      const { results } = await db
        .prepare("SELECT supplier_slug, SUM(amount_credits) AS balance FROM credit_ledger GROUP BY supplier_slug")
        .all<{ supplier_slug: string; balance: number }>();
      return Object.fromEntries(results.map((r) => [r.supplier_slug, r.balance]));
    },
    async listLedger(since, limit = 500) {
      const { results } = await db
        .prepare(`SELECT ${LEDGER_COLUMNS} FROM credit_ledger WHERE created_at >= ? ORDER BY created_at DESC LIMIT ?`)
        .bind(since, limit)
        .all<LedgerRow>();
      return results.map(ledgerFromRow);
    },
    async listLedgerFor(supplierSlug) {
      const { results } = await db
        .prepare(`SELECT ${LEDGER_COLUMNS} FROM credit_ledger WHERE supplier_slug = ? ORDER BY created_at`)
        .bind(supplierSlug)
        .all<LedgerRow>();
      return results.map(ledgerFromRow);
    },
    async saveMissedLead(m) {
      await db
        .prepare("INSERT INTO missed_leads (id, supplier_slug, created_at, data) VALUES (?, ?, ?, ?)")
        .bind(m.id, m.supplierSlug, m.createdAt, JSON.stringify(m))
        .run();
    },
    async listMissedLeads(since) {
      const { results } = await db
        .prepare("SELECT data FROM missed_leads WHERE created_at >= ? ORDER BY created_at")
        .bind(since)
        .all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as MissedLead);
    },
    async addListingSwitch(r) {
      await db
        .prepare("INSERT INTO listing_switches (id, supplier_slug, created_at, is_on, note) VALUES (?, ?, ?, ?, ?)")
        .bind(r.id, r.supplierSlug, r.createdAt, r.on ? 1 : 0, r.note)
        .run();
    },
    async getListingSwitches() {
      const { results } = await db
        .prepare(
          `SELECT id, supplier_slug, created_at, is_on, note FROM listing_switches s
           WHERE created_at = (SELECT MAX(created_at) FROM listing_switches WHERE supplier_slug = s.supplier_slug)`,
        )
        .all<{ id: string; supplier_slug: string; created_at: string; is_on: number; note: string }>();
      const out: Record<string, ListingSwitch> = {};
      for (const r of results) {
        out[r.supplier_slug] = { id: r.id, supplierSlug: r.supplier_slug, createdAt: r.created_at, on: r.is_on === 1, note: r.note };
      }
      return out;
    },

    async saveReferralConfirmation(c) {
      await db
        .prepare("INSERT OR REPLACE INTO referral_confirmations (application_id, created_at, data) VALUES (?, ?, ?)")
        .bind(c.applicationId, c.confirmedAt, JSON.stringify(c))
        .run();
    },
    getReferralConfirmation: (id) => one<ReferralConfirmation>("SELECT data FROM referral_confirmations WHERE application_id = ?", id),
    async listReferralConfirmations() {
      const { results } = await db.prepare("SELECT data FROM referral_confirmations ORDER BY created_at DESC").all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as ReferralConfirmation);
    },
    async claimReferralAward(award, lines) {
      // One transaction: if this application already has an award, the first
      // insert fails and nothing (including the ledger lines) is written.
      try {
        await db.batch([
          db
            .prepare("INSERT INTO referral_awards (application_id, created_at, data) VALUES (?, ?, ?)")
            .bind(award.applicationId, award.awardedAt, JSON.stringify(award)),
          ...lines.map((e) =>
            db
              .prepare(
                "INSERT INTO credit_ledger (id, supplier_slug, created_at, kind, amount_credits, paid_pence, enquiry_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
              )
              .bind(e.id, e.supplierSlug, e.createdAt, e.kind, e.amountCredits, e.paidPence ?? null, e.enquiryId, e.note),
          ),
        ]);
        return true;
      } catch (err) {
        if (String(err instanceof Error ? err.message : err).includes("UNIQUE")) return false;
        throw err;
      }
    },
    getReferralAward: (id) => one<ReferralAward>("SELECT data FROM referral_awards WHERE application_id = ?", id),
    async saveBlogPost(post, kind = "blog") {
      await db.prepare(`INSERT OR REPLACE INTO ${postTable[kind]} (slug, date, data) VALUES (?, ?, ?)`).bind(post.slug, post.date, JSON.stringify(post)).run();
    },
    getBlogPost: (slug, kind = "blog") => one<BlogPost>(`SELECT data FROM ${postTable[kind]} WHERE slug = ?`, slug),
    async listBlogPosts(kind = "blog") {
      const { results } = await db.prepare(`SELECT data FROM ${postTable[kind]} ORDER BY date DESC`).all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as BlogPost);
    },
    async deleteBlogPost(slug, kind = "blog") {
      await db.prepare(`DELETE FROM ${postTable[kind]} WHERE slug = ?`).bind(slug).run();
    },
    async saveBlogImage(img) {
      const meta: BlogImageMeta = { id: img.id, ext: img.ext, width: img.width, height: img.height };
      await db
        .prepare("INSERT INTO blog_images (id, created_at, content_type, meta, data) VALUES (?, ?, ?, ?, ?)")
        .bind(img.id, img.createdAt, img.contentType, JSON.stringify(meta), img.base64)
        .run();
    },
    async getBlogImage(id) {
      const row = await db
        .prepare("SELECT content_type, meta, data FROM blog_images WHERE id = ?")
        .bind(id)
        .first<{ content_type: string; meta: string; data: string }>();
      return row ? { ...(JSON.parse(row.meta) as BlogImageMeta), contentType: row.content_type, base64: row.data } : null;
    },
    async listReferralAwards() {
      const { results } = await db.prepare("SELECT data FROM referral_awards ORDER BY created_at DESC").all<{ data: string }>();
      return results.map((row) => JSON.parse(row.data) as ReferralAward);
    },
  };
}

function currentStore(): RecordStore {
  const db = bindings().DB;
  return db ? d1Store(db) : prototypeStore;
}

/** Picks the store per call, because the D1 binding is only available inside a request. */
export const recordStore: RecordStore = {
  saveInterestRegistration: (r) => currentStore().saveInterestRegistration(r),
  getInterestRegistration: (t) => currentStore().getInterestRegistration(t),
  listInterestRegistrations: (s) => currentStore().listInterestRegistrations(s),
  deleteInterestRegistration: (t) => currentStore().deleteInterestRegistration(t),
  updateInterestRegistration: (t, p) => currentStore().updateInterestRegistration(t, p),
  saveEnquiry: (e) => currentStore().saveEnquiry(e),
  updateEnquiry: (id, p) => currentStore().updateEnquiry(id, p),
  listEnquiries: (from, to) => currentStore().listEnquiries(from, to),
  saveFeedback: (f) => currentStore().saveFeedback(f),
  getFeedback: (t) => currentStore().getFeedback(t),
  listFeedback: (since) => currentStore().listFeedback(since),
  saveProgress: (p) => currentStore().saveProgress(p),
  getProgress: (t) => currentStore().getProgress(t),
  deleteProgress: (t) => currentStore().deleteProgress(t),
  getServiceOverrides: () => currentStore().getServiceOverrides(),
  saveServiceOverride: (o) => currentStore().saveServiceOverride(o),
  saveSupplierApplication: (a) => currentStore().saveSupplierApplication(a),
  getSupplierApplication: (id) => currentStore().getSupplierApplication(id),
  listSupplierApplications: () => currentStore().listSupplierApplications(),
  saveSpecialist: (s) => currentStore().saveSpecialist(s),
  listSpecialists: () => currentStore().listSpecialists(),
  addLedgerEntry: (e) => currentStore().addLedgerEntry(e),
  chargeIfFunded: (e) => currentStore().chargeIfFunded(e),
  getBalances: () => currentStore().getBalances(),
  listLedger: (since, limit) => currentStore().listLedger(since, limit),
  listLedgerFor: (slug) => currentStore().listLedgerFor(slug),
  saveMissedLead: (m) => currentStore().saveMissedLead(m),
  listMissedLeads: (since) => currentStore().listMissedLeads(since),
  addListingSwitch: (r) => currentStore().addListingSwitch(r),
  getListingSwitches: () => currentStore().getListingSwitches(),
  saveReferralConfirmation: (c) => currentStore().saveReferralConfirmation(c),
  getReferralConfirmation: (id) => currentStore().getReferralConfirmation(id),
  listReferralConfirmations: () => currentStore().listReferralConfirmations(),
  claimReferralAward: (a, lines) => currentStore().claimReferralAward(a, lines),
  getReferralAward: (id) => currentStore().getReferralAward(id),
  listReferralAwards: () => currentStore().listReferralAwards(),
  saveBlogPost: (p, k) => currentStore().saveBlogPost(p, k),
  getBlogPost: (s, k) => currentStore().getBlogPost(s, k),
  listBlogPosts: (k) => currentStore().listBlogPosts(k),
  deleteBlogPost: (s, k) => currentStore().deleteBlogPost(s, k),
  saveBlogImage: (i) => currentStore().saveBlogImage(i),
  getBlogImage: (id) => currentStore().getBlogImage(id),
};
