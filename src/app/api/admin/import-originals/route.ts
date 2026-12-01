import { copyOriginals } from "@/lib/postAdmin";

/** Copies the original Markdown blog posts and guides into /admin, once. Owner only. */
export const POST = (request: Request) => copyOriginals(request);
