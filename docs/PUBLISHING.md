# Publishing guides and blog posts

Guides live in `content/guides/` and blog posts in `content/blog/`. Each article is one Markdown file. The file name becomes the web address, so `content/blog/winter-draughts.md` is published at `/blog/winter-draughts`.

## Writing a blog post on /admin (the easy way)

1. Sign in at /admin and open the **Blog** tab.
2. Click **Write a new post**. Add a title, a short summary and the post, using the buttons for headings, bold, lists, links and images. Check it in **Preview**: it looks exactly as it will on the site.
3. A main image is optional. If you add one, describe it in a few words. Posts without one are shown as text only.
4. Click **Publish**, or pick a later date to schedule it.

Publishing starts a site update, and the post is live in about 5 minutes. (This needs the `GITHUB_DEPLOY_TOKEN` secret in Cloudflare. Without it, posts appear at the nightly update just after midnight.) Scheduled posts appear on their date with the nightly update. You can edit, unpublish or delete a post at any time. Its web address is fixed once it's been published.

## Adding a blog post as a file

1. Copy `content/blog/_TEMPLATE.md` and rename it.
2. Fill in `title`, `description` and `date`, then write the post.
3. Commit it to `main`. The site redeploys automatically.

## Scheduling posts

A post with a future `date` stays hidden until that day. You can commit a week of posts at once and they'll appear one a day. The site redeploys automatically every day at 00:05 UTC, which publishes that day's posts.

## Search engines

Every published guide and post is added to `/sitemap.xml` automatically, and posts are listed in the RSS feed at `/blog/rss.xml`. Each article page includes structured data (schema.org) and a canonical address.

## House style

- Write for a homeowner with a real question. Helpful first.
- British English. No em-dashes.
- Never imply grants or funding exist unless a specific, current scheme is named and linked to GOV.UK, with "at the time of writing".
- No "best" claims, no guarantees and no competitor comparisons.
- Link to a relevant guide or service where it genuinely helps.

Posting often only helps search rankings if each post is genuinely useful. Search engines treat large volumes of thin or repetitive content as a negative signal, so a smaller number of good posts is better than a daily post for its own sake.
