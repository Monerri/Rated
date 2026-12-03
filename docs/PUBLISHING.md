# Publishing guides and blog posts

Guides and blog posts are written and edited on /admin, in the **Guides** and **Blog** tabs. They work the same way.

## Writing or editing on /admin

1. Sign in at /admin and open the **Guides** or **Blog** tab.
2. Click **Write a new guide** (or post), or **Edit** on an existing one. Add a title, a short summary and the text, using the buttons for headings, bold, lists, links and images. Check it in **Preview**: it looks exactly as it will on the site.
3. A main image is optional. If you add one, describe it in a few words. Without one, it's shown as text only.
4. Tick **Show the byline** to show "By Robert, founder of Vetted North" (ticked for new posts), and set **Last reviewed** to the date you last checked the facts.
5. Click **Publish** (or **Save changes**), or pick a later date to schedule it.

Publishing starts a site update, and the change is live in about 5 minutes. (This needs the `GITHUB_DEPLOY_TOKEN` secret in Cloudflare. Without it, changes appear at the nightly update just after midnight.) Scheduled items appear on their date with the nightly update. You can edit, unpublish or delete at any time. The web address is fixed once it's been published.

Guides are listed on the Guides page under their related service (guides without one are under "Staying safe"), in the order shown on /admin. Use **Move up** and **Move down**, then **Save the new order**. The first three guides also appear on the home page.

## Where they're stored

Guides and posts live in the database behind /admin (the original Markdown files were copied in and removed in December 2026; they're still in the git history). Each deploy fetches the published ones from the live site and builds them into pages. If that fetch fails, the deploy stops rather than publishing a site without them.

## Search engines

Every published guide and post is added to `/sitemap.xml` automatically, and posts are listed in the RSS feed at `/blog/rss.xml`. Each article page includes structured data (schema.org) and a canonical address.

## House style

- Write for a homeowner with a real question. Helpful first.
- British English. No em-dashes.
- Never imply grants or funding exist unless a specific, current scheme is named and linked to GOV.UK, with "at the time of writing".
- No "best" claims, no guarantees and no competitor comparisons.
- Link to a relevant guide or service where it genuinely helps.

Posting often only helps search rankings if each post is genuinely useful. Search engines treat large volumes of thin or repetitive content as a negative signal, so a smaller number of good posts is better than a daily post for its own sake.
