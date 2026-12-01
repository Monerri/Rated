# Publishing guides and blog posts

Guides and blog posts are written and edited on /admin, in the **Guides** and **Blog** tabs. They work the same way.

## Writing or editing on /admin

1. Sign in at /admin and open the **Guides** or **Blog** tab.
2. Click **Write a new guide** (or post), or **Edit** on an existing one. Add a title, a short summary and the text, using the buttons for headings, bold, lists, links and images. Check it in **Preview**: it looks exactly as it will on the site.
3. A main image is optional. If you add one, describe it in a few words. Without one, it's shown as text only.
4. Click **Publish** (or **Save changes**), or pick a later date to schedule it.

Publishing starts a site update, and the change is live in about 5 minutes. (This needs the `GITHUB_DEPLOY_TOKEN` secret in Cloudflare. Without it, changes appear at the nightly update just after midnight.) Scheduled items appear on their date with the nightly update. You can edit, unpublish or delete at any time. The web address is fixed once it's been published.

Guides are listed on the Guides page under their related service (guides without one are under "Staying safe"), in the order shown on /admin. Use **Move up** and **Move down**, then **Save the new order**. The first three guides also appear on the home page.

## The original Markdown files

The first guides and blog posts were Markdown files in `content/guides/` and `content/blog/`. The owner copies them into /admin once, with **Copy them in to edit here** on either tab; after that the /admin copy replaces the file (even while it's a draft), and the files can be removed. A Markdown file added later is still published until it's copied in.

## Search engines

Every published guide and post is added to `/sitemap.xml` automatically, and posts are listed in the RSS feed at `/blog/rss.xml`. Each article page includes structured data (schema.org) and a canonical address.

## House style

- Write for a homeowner with a real question. Helpful first.
- British English. No em-dashes.
- Never imply grants or funding exist unless a specific, current scheme is named and linked to GOV.UK, with "at the time of writing".
- No "best" claims, no guarantees and no competitor comparisons.
- Link to a relevant guide or service where it genuinely helps.

Posting often only helps search rankings if each post is genuinely useful. Search engines treat large volumes of thin or repetitive content as a negative signal, so a smaller number of good posts is better than a daily post for its own sake.
