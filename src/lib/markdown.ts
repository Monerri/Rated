import { Marked, type Tokens } from "marked";

/**
 * Turns a post written on /admin into HTML, the same way the Markdown files
 * in content/ are rendered, so posts look identical. Safe for text typed by
 * anyone with admin access: raw HTML is shown as text, links can only go to
 * web addresses, email or pages on this site, and images only to our own
 * uploads. No server code here, so the editor's preview uses it too.
 */
const SAFE_LINK = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;
const SAFE_IMAGE = /^\/blog-images\/[a-z0-9]+\.(jpg|png|webp)$/i;

const marked = new Marked({
  gfm: true,
  walkTokens(token) {
    if (token.type === "link") {
      const t = token as Tokens.Link;
      if (!SAFE_LINK.test(t.href)) t.href = "#";
    }
    if (token.type === "image") {
      const t = token as Tokens.Image;
      if (!SAFE_IMAGE.test(t.href)) t.href = "";
    }
  },
});

export function renderPostMarkdown(source: string): string {
  // Raw HTML isn't allowed: "<" is shown as written rather than becoming a tag.
  return marked.parse(source.replace(/</g, "&lt;"), { async: false });
}

/** Rough word count, for reading time. */
export function wordCount(source: string): number {
  return source.split(/\s+/).filter(Boolean).length;
}
