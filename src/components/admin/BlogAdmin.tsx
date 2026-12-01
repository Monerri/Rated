"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { services } from "@/config/services";
import { site } from "@/config/site";
import { buttonClass } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Form";
import { limits, slugify } from "@/lib/blog-shared";
import { ordinalDate } from "@/lib/format";
import { renderPostMarkdown } from "@/lib/markdown";
import type { BlogPost } from "@/lib/types";

type Listed = BlogPost & { state: "draft" | "scheduled" | "published" };
type Deploy = "started" | "not_configured" | "failed" | null;

const today = () => new Date().toISOString().slice(0, 10);
const field = "w-full rounded-lg border-[1.5px] border-line-strong bg-surface px-3.5 text-[16px] text-ink focus:border-blue focus:outline-none";
const STATE_TEXT: Record<Listed["state"], string> = { draft: "✎ Draft", scheduled: "◷ Scheduled", published: "✓ Published" };

/** Shrinks a photo in the browser (longest side 1600px) and returns it as JPEG, base64. */
async function resize(file: File): Promise<{ base64: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  return { base64: dataUrl.split(",")[1], width, height };
}

function deployMessage(deploy: Deploy, what: string): string {
  if (deploy === "started") return `${what} It'll be live on the site in about 5 minutes.`;
  if (deploy === "not_configured") return `${what} It'll appear on the site at the next nightly update, just after midnight.`;
  if (deploy === "failed") return `${what} The site update couldn't start just now, so it'll appear at the next nightly update, just after midnight.`;
  return what;
}

/** The Blog tab on /admin: write, preview, publish, schedule, unpublish and delete posts. */
export function BlogAdmin({ token }: { token: string }) {
  const [posts, setPosts] = useState<Listed[]>([]);
  const [editing, setEditing] = useState<Listed | "new" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const auth = { authorization: `Bearer ${token}` };

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/blog", { headers: { authorization: `Bearer ${token}` } });
    if (res.ok) setPosts(((await res.json()) as { posts: Listed[] }).posts);
  }, [token]);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    void load();
  }, [load]);

  if (editing) {
    return (
      <PostEditor
        token={token}
        post={editing === "new" ? null : editing}
        onDone={(text) => {
          setEditing(null);
          setMessage(text);
          void load();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <section aria-labelledby="blog-heading" className="grid min-w-0 gap-4">
      <h2 id="blog-heading" className="text-2xl font-bold">
        Blog posts
      </h2>
      <p className="text-[15px] text-muted">
        Posts written here appear on the blog alongside the existing ones. A main image is optional: posts without one are shown as
        text only.
      </p>
      {message && (
        <p role="status" className="rounded-[var(--radius-card)] border border-line bg-surface p-4 font-semibold">
          {message}
        </p>
      )}
      <button type="button" className={`${buttonClass("primary")} justify-self-start`} onClick={() => setEditing("new")}>
        Write a new post
      </button>
      {posts.length === 0 ? (
        <p className="text-muted">No posts written here yet.</p>
      ) : (
        <ul className="grid gap-3">
          {posts.map((p) => (
            <li key={p.slug} className="grid min-w-0 gap-2 rounded-[var(--radius-card)] border border-line bg-surface p-4 text-[15px]">
              <p className="font-semibold">{p.title}</p>
              <p className="text-muted">
                {STATE_TEXT[p.state]}
                {p.state === "draft" ? "" : ` · ${ordinalDate(`${p.date}T12:00:00Z`, true)}`} · /blog/{p.slug}
                {p.image ? " · with image" : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setEditing(p)}>
                  Edit
                </button>
                {p.state === "published" && (
                  <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
                    View on the site
                  </a>
                )}
                <button
                  type="button"
                  className={buttonClass("secondary", "sm")}
                  onClick={async () => {
                    if (!window.confirm(`Delete "${p.title}"? This can't be undone.`)) return;
                    const res = await fetch(`/api/admin/blog/${p.slug}`, { method: "DELETE", headers: auth });
                    const body = (await res.json().catch(() => ({}))) as { deploy?: Deploy };
                    setMessage(res.ok ? deployMessage(body.deploy ?? null, `"${p.title}" has been deleted.`) : "That didn't work.");
                    void load();
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PostEditor({ token, post, onDone, onCancel }: { token: string; post: Listed | null; onDone: (m: string) => void; onCancel: () => void }) {
  const locked = !!post?.firstPublishedAt;
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(!!post);
  const [summary, setSummary] = useState(post?.summary ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [image, setImage] = useState<BlogPost["image"]>(post?.image ?? null);
  const [service, setService] = useState(post?.service ?? "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription ?? "");
  const [date, setDate] = useState(post?.date ?? today());
  const [view, setView] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const shownSlug = locked ? post!.slug : slugEdited ? slug : slugify(title);

  async function upload(file: File): Promise<{ id: string; ext: "jpg" | "png" | "webp"; width: number; height: number } | null> {
    setError(null);
    try {
      const { base64, width, height } = await resize(file);
      const res = await fetch("/api/admin/blog/images", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ contentType: "image/jpeg", base64, width, height }),
      });
      const out = (await res.json()) as { id?: string; ext?: "jpg"; error?: string };
      if (!res.ok || !out.id) throw new Error(out.error ?? "Upload failed.");
      return { id: out.id, ext: out.ext ?? "jpg", width, height };
    } catch (e) {
      setError(e instanceof Error ? e.message : "That image couldn't be uploaded.");
      return null;
    }
  }

  /** Wraps the selected text (or a placeholder) with Markdown, for the formatting buttons. */
  function wrap(before: string, after = "", placeholder = "text", block = false) {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const chosen = body.slice(s, e) || placeholder;
    const lead = block && s > 0 && body[s - 1] !== "\n" ? "\n\n" : "";
    const next = `${body.slice(0, s)}${lead}${before}${chosen}${after}${body.slice(e)}`;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const start = s + lead.length + before.length;
      el.setSelectionRange(start, start + chosen.length);
    });
  }

  function list(prefix: (i: number) => string) {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const lines = (body.slice(s, e) || "First point\nSecond point").split("\n");
    const lead = s > 0 && body[s - 1] !== "\n" ? "\n\n" : "";
    setBody(`${body.slice(0, s)}${lead}${lines.map((l, i) => `${prefix(i)}${l}`).join("\n")}\n${body.slice(e)}`);
    requestAnimationFrame(() => el.focus());
  }

  async function save(status: "draft" | "published") {
    setBusy(true);
    setError(null);
    setErrors({});
    const payload = { title, slug: shownSlug, summary, body, image, service: service || null, seoTitle, seoDescription, status, date };
    const res = await fetch(post ? `/api/admin/blog/${post.slug}` : "/api/admin/blog", {
      method: post ? "PUT" : "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    setBusy(false);
    const out = (await res?.json().catch(() => null)) as { error?: string; fields?: Record<string, string>; post?: Listed; deploy?: Deploy } | null;
    if (!res?.ok || !out?.post) {
      setErrors(out?.fields ?? {});
      setError(out?.error ?? "That didn't save. Please try again.");
      return;
    }
    const p = out.post;
    const when = ordinalDate(`${p.date}T12:00:00Z`, true);
    onDone(
      p.state === "draft"
        ? deployMessage(post?.state === "published" ? (out.deploy ?? null) : null, post?.state === "published" ? `"${p.title}" is now a draft and has been taken off the blog.` : `"${p.title}" is saved as a draft.`)
        : p.state === "scheduled"
          ? `"${p.title}" is scheduled for ${when}. It'll appear on the blog that morning.`
          : deployMessage(out.deploy ?? null, `"${p.title}" is published.`),
    );
  }

  const previewHtml = renderPostMarkdown(body).replace(/\/blog-images\/([a-z0-9]+)\.(jpg|png|webp)/gi, "/api/blog/images/$1");
  const future = date > today();
  const counter = (n: number, max: number) => (
    <span className={`text-sm ${n > max ? "font-semibold" : "text-muted"}`}>
      {n} / {max} characters{n > max ? " (too long for search results)" : ""}
    </span>
  );

  return (
    <section aria-labelledby="editor-heading" className="grid min-w-0 gap-5">
      <h2 id="editor-heading" className="text-2xl font-bold">
        {post ? `Edit: ${post.title}` : "Write a new post"}
      </h2>

      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold">Title</span>
        <input className={`${field} min-h-11`} value={title} maxLength={limits.title} onChange={(e) => setTitle(e.target.value)} aria-invalid={errors.title ? true : undefined} />
        {errors.title && <span className="text-sm font-semibold">{errors.title}</span>}
      </label>

      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold">Web address</span>
        <span className="-mt-1 text-sm text-muted">
          {locked ? "Fixed now the post has been published, so links to it keep working." : "Made from the title. You can change it until the post is published."}
        </span>
        <span className="flex min-w-0 items-center gap-1 text-[15px]">
          <span className="shrink-0 text-muted">{site.domain}/blog/</span>
          <input
            className={`${field} min-h-11 min-w-0`}
            value={shownSlug}
            disabled={locked}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
            }}
            aria-invalid={errors.slug ? true : undefined}
          />
        </span>
        {errors.slug && <span className="text-sm font-semibold">{errors.slug}</span>}
      </label>

      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold">Summary</span>
        <span className="-mt-1 text-sm text-muted">One or two sentences, shown on the blog list and under the title.</span>
        <textarea className={`${field} min-h-[80px] py-3`} value={summary} maxLength={limits.summary} onChange={(e) => setSummary(e.target.value)} aria-invalid={errors.summary ? true : undefined} />
        {errors.summary && <span className="text-sm font-semibold">{errors.summary}</span>}
      </label>

      <div className="grid gap-2">
        <span className="text-[15px] font-semibold">Main image (optional)</span>
        {image ? (
          <div className="grid gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/blog/images/${image.id}`} alt="" className="max-h-64 w-auto justify-self-start rounded-lg border border-line" />
            <label className="grid gap-1.5">
              <span className="text-[15px] font-semibold">Describe the image</span>
              <span className="-mt-1 text-sm text-muted">For people who can&apos;t see it, and for search engines. For example: Condensation on a double-glazed window.</span>
              <input className={`${field} min-h-11`} value={image.alt} maxLength={limits.alt} onChange={(e) => setImage({ ...image, alt: e.target.value })} aria-invalid={errors.imageAlt ? true : undefined} />
              {errors.imageAlt && <span className="text-sm font-semibold">{errors.imageAlt}</span>}
            </label>
            <button type="button" className={`${buttonClass("secondary", "sm")} justify-self-start`} onClick={() => setImage(null)}>
              Remove the image
            </button>
          </div>
        ) : (
          <>
            <span className="-mt-1 text-sm text-muted">Shown at the top of the post and on its card. Without one, the post is shown as text only.</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="text-[15px]"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const up = await upload(file);
                if (up) setImage({ ...up, alt: "" });
                e.target.value = "";
              }}
            />
          </>
        )}
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[15px] font-semibold">The post</span>
          <div className="flex gap-2" role="group" aria-label="Write or preview">
            {(["write", "preview"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`min-h-11 rounded-full border-[1.5px] px-4 text-[15px] font-semibold ${view === v ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink"}`}
              >
                {view === v ? "● " : ""}
                {v === "write" ? "Write" : "Preview"}
              </button>
            ))}
          </div>
        </div>
        {view === "write" ? (
          <>
            <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Formatting">
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => wrap("## ", "\n", "Heading", true)}>
                Heading
              </button>
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => wrap("### ", "\n", "Subheading", true)}>
                Subheading
              </button>
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => wrap("**", "**", "bold text")}>
                <strong>Bold</strong>
              </button>
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => list(() => "- ")}>
                • Bullet list
              </button>
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => list((i) => `${i + 1}. `)}>
                1. Numbered list
              </button>
              <button
                type="button"
                className={buttonClass("secondary", "sm")}
                onClick={() => {
                  const url = window.prompt("Link to which web address? For example https://www.gov.uk/… or /guides/…");
                  if (url) wrap("[", `](${url.trim()})`, "link text");
                }}
              >
                Link
              </button>
              <label className={`${buttonClass("secondary", "sm")} cursor-pointer`}>
                Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const alt = window.prompt("Describe the image in a few words, for people who can't see it:");
                    if (!alt?.trim()) return setError("Images in the post need a description, so it wasn't added.");
                    const up = await upload(file);
                    if (up) wrap(`![${alt.trim().replace(/[[\]]/g, "")}](/blog-images/${up.id}.${up.ext})`, "\n", "", true);
                  }}
                />
              </label>
            </div>
            <textarea
              ref={bodyRef}
              className={`${field} min-h-[360px] py-3 font-mono text-[15px] leading-relaxed`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-label="The post"
              aria-invalid={errors.body ? true : undefined}
            />
            <span className="text-sm text-muted">
              Use the buttons to format, then check it in Preview. A blank line starts a new paragraph.
            </span>
          </>
        ) : (
          <div className="grid gap-6 rounded-[var(--radius-panel)] border border-line bg-ground p-4 sm:p-6">
            <h1 className="text-[34px] font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-[44px]">{title || "Your title"}</h1>
            <p className="text-xl text-muted">{summary || "Your summary"}</p>
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/blog/images/${image.id}`} alt={image.alt} className="h-auto w-full rounded-[var(--radius-card)]" />
            )}
            <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        )}
        {errors.body && <span className="text-sm font-semibold">{errors.body}</span>}
      </div>

      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold">Related service (optional)</span>
        <span className="-mt-1 text-sm text-muted">Adds a &ldquo;Find a specialist&rdquo; box at the end of the post.</span>
        <select className={`${field} min-h-11`} value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">None</option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      <details className="grid gap-3 rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-semibold">Search engine settings (optional)</summary>
        <p className="mt-2 text-sm text-muted">Leave blank to use the title and summary.</p>
        <label className="mt-3 grid gap-1.5">
          <span className="text-[15px] font-semibold">Title for search results</span>
          <input className={`${field} min-h-11`} value={seoTitle} placeholder={title} maxLength={limits.seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
          {counter((seoTitle || title).length, 60)}
        </label>
        <label className="mt-3 grid gap-1.5">
          <span className="text-[15px] font-semibold">Description for search results</span>
          <textarea className={`${field} min-h-[70px] py-3`} value={seoDescription} placeholder={summary} maxLength={limits.seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
          {counter((seoDescription || summary).length, 155)}
        </label>
      </details>

      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold">Publish date</span>
        <span className="-mt-1 text-sm text-muted">Today publishes straight away. A later date schedules it for that morning.</span>
        <input type="date" className={`${field} min-h-11 max-w-[14rem]`} value={date} onChange={(e) => setDate(e.target.value || today())} />
      </label>

      {error && <FormError>{error}</FormError>}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} className={buttonClass("primary")} onClick={() => void save("published")}>
          {busy ? "Saving…" : post?.state === "published" ? "Save changes" : future ? `Schedule for ${ordinalDate(`${date}T12:00:00Z`)}` : "Publish"}
        </button>
        <button type="button" disabled={busy} className={buttonClass("secondary")} onClick={() => void save("draft")}>
          {post && post.state !== "draft" ? "Unpublish (make it a draft)" : "Save as draft"}
        </button>
        <button type="button" className={buttonClass("secondary")} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
