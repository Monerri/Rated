import { published } from "@/lib/postAdmin";

/**
 * Published blog posts written on /admin. The deploy's build fetches this
 * (scripts/fetch-blog-posts.mjs) and builds them into static pages. Public:
 * it only returns posts that are already live.
 */
export const GET = () => published("blog");
